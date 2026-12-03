import { ActionLink, type ActionLinkProps } from "@pixxl-tools/components";

type PlaygroundActionLinkProps = Omit<ActionLinkProps, "asChild" | "href"> & {
  href: string;
};

/**
 * A button-styled link into the playground that loads a new document (a
 * plain `<a>`, not next/link): only the playground's Content Security
 * Policy allows the `new Function` its editors need (R2-025), and a policy
 * belongs to the document, so a client-side navigation would keep the
 * previous page's stricter one.
 */
export default function PlaygroundActionLink({
  children,
  href,
  ...props
}: PlaygroundActionLinkProps) {
  return (
    <ActionLink asChild {...props}>
      <a href={href}>{children}</a>
    </ActionLink>
  );
}
