export function validateTranslations(value, location) {
  if (!value || typeof value !== 'object') return;
  if (Object.hasOwn(value, 'en') || Object.hasOwn(value, 'ar')) {
    for (const locale of ['en', 'ar']) {
      // Explicit null records intentionally omitted optional copy.
      const translated = value[locale];
      if (translated !== null && !(typeof translated === 'string' && translated.trim()) &&
          !(Array.isArray(translated) && translated.length)) {
        throw new Error(`${location}: missing ${locale} translation`);
      }
    }
  }
  for (const [key, field] of Object.entries(value)) validateTranslations(field, `${location}.${key}`);
}

export function validatePublicPath(relative) {
  const sensitive = /^(?:\.|node_modules$|secrets?(?:[.-]|$)|credentials?\.(?:json|txt)$)|\.(?:pem|key|pfx|p12|env)$/i;
  if (relative.split('/').some(segment => !segment || sensitive.test(segment) || /[%?#\s]/.test(segment))) {
    throw new Error(`Unsafe public asset path: ${relative}`);
  }
}

export function registerRoute(routes, route, value) {
  if (Object.hasOwn(routes, route)) throw new Error(`Duplicate route: ${route}`);
  routes[route] = value;
}
