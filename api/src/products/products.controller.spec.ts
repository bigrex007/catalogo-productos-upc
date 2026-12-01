import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { ProductsController } from './products.controller';

/** Guards against route wiring mistakes (e.g. two verbs on one method, where one is lost). */
describe('ProductsController routes', () => {
  const routes = Object.getOwnPropertyNames(ProductsController.prototype)
    .filter((name) => name !== 'constructor')
    .map((name) => {
      const handler = (
        ProductsController.prototype as unknown as Record<string, object>
      )[name];
      return {
        name,
        method: Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod,
        path: Reflect.getMetadata(PATH_METADATA, handler) as string,
        roles: Reflect.getMetadata(ROLES_KEY, handler) as string[] | undefined,
      };
    });

  const route = (method: RequestMethod, path: string) =>
    routes.find((r) => r.method === method && r.path === path);

  it.each([
    [RequestMethod.GET, '/', undefined],
    [RequestMethod.GET, ':id', undefined],
    [RequestMethod.POST, '/', ['admin']],
    [RequestMethod.PUT, ':id', ['admin']],
    [RequestMethod.PATCH, ':id', ['admin']],
    [RequestMethod.GET, ':id/delete', ['admin']],
  ])('%s %s exists with roles %p', (method, path, roles) => {
    const found = route(method, path);
    expect(found).toBeDefined();
    expect(found?.roles).toEqual(roles);
  });
});
