import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import svelte from "eslint-plugin-svelte";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

// Without the rules that need types: those are svelte-check's job.
export default defineConfig(
	globalIgnores(["build/", ".svelte-kit/"]),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	// Turns off the rules Prettier already takes care of.
	prettier,
	svelte.configs.prettier,
	{
		linterOptions: { reportUnusedDisableDirectives: "error" },
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
		},
		rules: {
			// TypeScript finds these itself, and knows the types ESLint doesn't.
			"no-undef": "off",
			// `const { [key]: _, ...others } = all` is how to leave a key out.
			"@typescript-eslint/no-unused-vars": [
				"error",
				{ ignoreRestSiblings: true },
			],
			// The pages are always served from the root, so there's no base path
			// to resolve links against.
			"svelte/no-navigation-without-resolve": "off",
			// State here is replaced ($state.raw), not changed in place, so plain
			// Sets and Dates are fine; the rule can't tell.
			"svelte/prefer-svelte-reactivity": "off",
		},
	},
	{
		files: ["**/*.svelte", "**/*.svelte.ts"],
		languageOptions: { parserOptions: { parser: ts.parser } },
	}
);
