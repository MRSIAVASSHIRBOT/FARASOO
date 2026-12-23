export type CloudflareDatabaseSelectionContext = {
  mode?: string;
  isPreview?: boolean;
};

export type CloudflareDatabaseIds = {
  preview?: string;
  production?: string;
};

/**
 * Selects an existing D1 resource without ever falling back from Preview
 * to Production. Local development and tests use the local D1 binding.
 */
export function selectCloudflareD1DatabaseId(
  context: CloudflareDatabaseSelectionContext,
  ids: CloudflareDatabaseIds,
): string | undefined {
  if (context.mode === "development" || context.mode === "test") {
    return undefined;
  }

  return context.isPreview ? ids.preview : ids.production;
}
