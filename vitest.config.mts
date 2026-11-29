import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Feature worktrees live under .claude/ inside the checkout; their tests aren't this tree's.
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
});
