import { redirect } from "next/navigation";
import { LATEST_DOCUMENTATION_VERSION } from "../../lib/documentationVersions.mjs";
import { playgroundVersionRoute } from "../../lib/siteConstants";

export default function Playground() {
  redirect(playgroundVersionRoute(LATEST_DOCUMENTATION_VERSION));
}
