import { FooterBar, Link as PixxlLink } from "@pixxl-tools/components";
import { EXTERNAL_LINKS } from "../lib/siteConstants";
import { formatMessage } from "../lib/messages.mjs";
import messages from "../messages/en.json";

type SiteFooterProps = {
  year: number;
};

export default function SiteFooter({ year }: SiteFooterProps) {
  return (
    <FooterBar
      contact={{ href: EXTERNAL_LINKS.support, label: messages.footer.support }}
      meta={formatMessage(messages.footer.copyright, { year: String(year) })}
      separator={messages.footer.separator}
      text={
        <>
          {messages.footer.credit}{" "}
          <PixxlLink href={EXTERNAL_LINKS.author}>
            {messages.footer.creditAuthor}
          </PixxlLink>
          .
        </>
      }
    />
  );
}
