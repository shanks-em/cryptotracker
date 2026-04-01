import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

// @Global() rend PrismaService disponible dans tous les modules
// sans avoir besoin de l'importer individuellement
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
