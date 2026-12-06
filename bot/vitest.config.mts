import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: './wrangler.json' },
			miniflare: {
				bindings: {
					BOT_TOKEN: '123456:fixture-token',
					SECRET_PATH: 'fixture',
					WEBAPP_URL: 'https://example.invalid',
				},
			},
		}),
	],
});
