import { redirect } from "next/navigation";

// Temporary redirect, not permanent: a 308 is cached by browsers effectively
// forever and cannot be recalled, and `/` is a plausible future landing page.
export default function RootPage() {
  redirect("/menu");
}
