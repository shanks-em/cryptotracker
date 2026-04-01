import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../config/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // ─── Register ─────────────────────────────────────────────

  async register(dto: RegisterDto) {
    // Vérifie l'unicité de l'email et du username
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, { username: dto.username }] },
    });

    if (existing) {
      throw new ConflictException(
        existing.email === dto.email
          ? 'Email already in use'
          : 'Username already taken',
      );
    }

    // Hash bcrypt avec coût 12 (bon équilibre sécurité/performance)
    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email:    dto.email,
        username: dto.username,
        password: hashedPassword,
      },
      select: { id: true, email: true, username: true, createdAt: true },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.username);
    return { user, ...tokens };
  }

  // ─── Login ────────────────────────────────────────────────

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // Message d'erreur générique pour éviter l'énumération d'emails
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.username);
    const { password: _, ...userSafe } = user;
    return { user: userSafe, ...tokens };
  }

  // ─── Refresh Token Rotation ───────────────────────────────

  async refresh(refreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Pattern rotation : révoque l'ancien token, crée un nouveau pair
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    const { user } = stored;
    return this.generateTokens(user.id, user.email, user.username);
  }

  // ─── Logout ───────────────────────────────────────────────

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { token: refreshToken },
      data: { revoked: true },
    });
    return { success: true };
  }

  // ─── Private Helpers ──────────────────────────────────────

  /**
   * Génère un pair access token (15min) + refresh token (7j)
   * et persiste le refresh token en base
   */
  private async generateTokens(userId: string, email: string, username: string) {
    const payload = { sub: userId, email, username };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(payload, {
      secret:    process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });

    // Expire dans 7 jours
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: { token: refreshToken, userId, expiresAt },
    });

    return { accessToken, refreshToken };
  }
}
