import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where:  { id },
      select: { id: true, email: true, username: true, currency: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async updatePreferences(id: string, data: { currency?: string; timezone?: string }) {
    return this.prisma.user.update({
      where:  { id },
      data,
      select: { id: true, email: true, username: true, currency: true },
    });
  }
}
