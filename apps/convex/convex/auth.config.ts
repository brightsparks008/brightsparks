function trim(value?: string | null) {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function deriveSiteUrlFromConvexUrl(convexUrl?: string) {
  const normalized = trim(convexUrl);
  if (!normalized) {
    return undefined;
  }

  return normalized.replace(".convex.cloud", ".convex.site");
}

const domain =
  trim(process.env.SITE_URL) ??
  trim(process.env.CONVEX_SITE_URL) ??
  deriveSiteUrlFromConvexUrl(process.env.CONVEX_URL);

export default {
  providers: [
    {
      domain,
      applicationID: "convex",
    },
  ],
};
