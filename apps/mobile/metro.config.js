// Metro config for the BHAR monorepo.
// Makes `@bhar/core` resolvable even if npm workspaces did not create the
// node_modules/@bhar/core link (e.g. `npm install` run inside apps/mobile, or Windows link issues).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
const coreRoot = path.resolve(monorepoRoot, 'packages/core');

const config = getDefaultConfig(projectRoot);

config.watchFolders = Array.from(new Set([...(config.watchFolders || []), coreRoot]));
config.resolver.nodeModulesPaths = Array.from(new Set([
  ...(config.resolver.nodeModulesPaths || []),
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]));

const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@bhar/core') {
    return { type: 'sourceFile', filePath: path.join(coreRoot, 'src', 'index.ts') };
  }
  return (defaultResolve || context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
