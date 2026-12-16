import BusinessDetailClient from "./business-detail-client";

export const instant = false;

export default async function BusinessDetailPage({ params }) {
  const { id } = await params;
  return <BusinessDetailClient businessId={id} />;
}
