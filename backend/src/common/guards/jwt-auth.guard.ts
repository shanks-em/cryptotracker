import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard JWT global — protège toutes les routes par défaut
 * Usage : @UseGuards(JwtAuthGuard) sur controller ou route
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
