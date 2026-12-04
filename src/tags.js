import {
  Beer,
  Bike,
  Coffee,
  Footprints,
  Landmark,
  Mountain,
  Pizza,
  Ticket,
  Trees,
  UtensilsCrossed,
} from "lucide-react";

// The fixed list of post tags. The database only accepts these slugs
// (supabase/migrations/0004_post_tags.sql), so change both together.
export const TAGS = [
  { slug: "restaurants", label: "Restaurants", Icon: UtensilsCrossed },
  { slug: "fast-food", label: "Fast food", Icon: Pizza },
  { slug: "coffee", label: "Coffee", Icon: Coffee },
  { slug: "bars", label: "Bars", Icon: Beer },
  { slug: "activities", label: "Fun activities", Icon: Ticket },
  { slug: "parks", label: "Parks", Icon: Trees },
  { slug: "walks", label: "Walks", Icon: Footprints },
  { slug: "run-bike", label: "Run & bike", Icon: Bike },
  { slug: "views", label: "Views", Icon: Mountain },
  { slug: "arts", label: "Arts & culture", Icon: Landmark },
];

export const MAX_TAGS = 3;

const bySlug = new Map(TAGS.map((tag) => [tag.slug, tag]));

export const findTag = (slug) => bySlug.get(slug) ?? null;

// Known tags for a post, in the list's order, ignoring anything unknown.
export const tagsFor = (slugs) =>
  TAGS.filter((tag) => (slugs ?? []).includes(tag.slug));
