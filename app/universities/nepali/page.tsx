import UniversityListingRoute, {
  universityListingMetadata,
  type ListingProps,
} from "@/components/education/university-listing/ListingRoute";

export const generateMetadata = (props: ListingProps) =>
  universityListingMetadata(props, "/universities/nepali", "Universities in Nepal");

export default function NepaliUniversitiesPage(props: ListingProps) {
  return <UniversityListingRoute type="nepali" {...props} />;
}
