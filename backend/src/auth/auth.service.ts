import { Injectable, BadRequestException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // 1. Register new user
  async register(name: string, email: string, password: string): Promise<{ message: string; token: string }> {
    if (!name || !email || !password) {
      throw new BadRequestException('All signup fields are required');
    }
    if (password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long');
    }

    const emailLower = email.toLowerCase();
    const existing = await this.usersService.findByEmail(emailLower);
    if (existing) {
      throw new BadRequestException('Email address is already in use');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate 6-char verification token
    const verificationToken = crypto.randomBytes(3).toString('hex').toUpperCase();

    // Default first user as Admin for portfolio utility/ease of testing
    const count = await this.userRepository.count();
    const role = count === 0 ? 'admin' : 'user';

    const user = await this.usersService.create({
      name,
      email: emailLower,
      password: hashedPassword,
      role,
      isVerified: false,
      verificationToken,
    });

    // Send verification email mock/real
    await this.mailService.sendVerificationEmail(user.email, user.name, verificationToken);

    return {
      message: 'Account registered successfully. Verification token has been sent to your email.',
      token: verificationToken,
    };
  }

  // 2. Validate user and return JWT
  async login(email: string, password: string): Promise<{ token: string; user: any }> {
    if (!email || !password) {
      throw new BadRequestException('Email and password are required');
    }

    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });
    
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user is verified
    if (!user.isVerified) {
      throw new UnauthorizedException('Please verify your email address before signing in.');
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password!);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate token
    const payload = { sub: user.id, email: user.email, role: user.role };
    const token = this.jwtService.sign(payload);

    // Filter sensitive fields
    const userProfile = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    return {
      token,
      user: userProfile,
    };
  }

  // 3. Verify Registration Token
  async verifyEmail(token: string): Promise<{ message: string }> {
    if (!token) {
      throw new BadRequestException('Verification token is required');
    }

    const user = await this.userRepository.findOne({
      where: { verificationToken: token.toUpperCase() },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    user.isVerified = true;
    user.verificationToken = null; // Clear token
    await this.userRepository.save(user);

    return { message: 'Email verified successfully. You can now sign in.' };
  }

  // 4. Forgot Password - Generate Recovery Code
  async forgotPassword(email: string): Promise<{ message: string; token: string }> {
    if (!email) {
      throw new BadRequestException('Email address is required');
    }

    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new NotFoundException('No account found with this email address');
    }

    // Generate 6-char password recovery token
    const resetToken = crypto.randomBytes(3).toString('hex').toUpperCase();
    
    // Token valid for 1 hour
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + 1);

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = expiry;
    await this.userRepository.save(user);

    // Send email
    await this.mailService.sendPasswordResetEmail(user.email, user.name, resetToken);

    return {
      message: 'Password reset token has been sent to your email.',
      token: resetToken,
    };
  }

  // 5. Reset Password
  async resetPassword(token: string, newPass: string): Promise<{ message: string }> {
    if (!token || !newPass) {
      throw new BadRequestException('Token and new password are required');
    }
    if (newPass.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters');
    }

    const user = await this.userRepository.findOne({
      where: { passwordResetToken: token.toUpperCase() },
    });

    if (!user) {
      throw new BadRequestException('Invalid recovery token');
    }

    // Check expiration
    const now = new Date();
    if (user.passwordResetExpires && user.passwordResetExpires < now) {
      throw new BadRequestException('Recovery token has expired');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPass, salt);

    user.password = hashedPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await this.userRepository.save(user);

    return { message: 'Password reset successfully. You can now sign in with your new password.' };
  }
}
