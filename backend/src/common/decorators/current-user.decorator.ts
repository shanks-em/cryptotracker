import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Décorateur pour extraire l'utilisateur courant du JWT
 * 
 * Usage : 
 *   async getProfile(@CurrentUser() user: JwtPayload) { ... }
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    // Si data est fourni, retourne seulement ce champ (ex: @CurrentUser('id'))
    return data ? user?.[data] : user;
  },
);
