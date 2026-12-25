import UniversityListingRoute, {
  universityListingMetadata,
  type ListingProps,
} from "@/components/education/university-listing/ListingRoute";

export const generateMetadata = (props: ListingProps) =>
  universityListingMetadata(props, "/universities/foreign", "Foreign Universities");

export default function ForeignUniversitiesPage(props: ListingProps) {
  return <UniversityListingRoute type="foreign" {...props} />;
}
