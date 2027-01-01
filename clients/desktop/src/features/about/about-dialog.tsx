/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: about-dialog.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { classNames } from "@/components/ui/class-names";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { LogoAnimation } from "@/components/ui/logo-animation";
import { ABOUT_PAGE, guideOf } from "@/lib/addresses";
import { formatDayOfRelease } from "@/lib/format";
import { useMirror, usePreferences, useServices, useWords } from "@/services/services";
import { UpdateCard } from "./update-card";

const NAME = "SlideFiller";
const REPOSITORY = "https://github.com/thnhmai06/SlideFiller";
const SPONSOR = "https://github.com/sponsors/thnhmai06";
const KOFI = "https://ko-fi.com/thnhmai06";
const WAYS = [
  { name: "GitHub Sponsors", icon: "github", address: SPONSOR },
  { name: "Ko-fi", icon: "kofi", address: KOFI },
] as const;
const AUTHOR = { name: "Mai Thành", login: "thnhmai06" };
const CREDITS = [
  { role: "creator", people: [AUTHOR] },
  { role: "logo", people: [{ name: "Nguyễn Hoàng Văn", login: "NAV-adsf23fd" }] },
] as const;
type Person = (typeof CREDITS)[number]["people"][number];

const profile = (login: string) => `https://github.com/${login}`;
const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .slice(-2)
    .join("")
    .toUpperCase();

export function AboutDialog({ onDismiss }: { onDismiss: () => void }) {
  const words = useWords();
  const text = words.about;
  const { shell, machine } = useServices();
  const language = usePreferences((preferences) => preferences.language);
  const info = useMirror((mirror) => mirror.info);
  // A semantic version has a hyphen only before what makes it a pre-release.
  const isPrerelease = info?.version.includes("-");
  // The names are those of the template and of the ids in it.
  const report = new URLSearchParams({
    template: "bug_report.yml",
    version: info?.version ?? "",
    system: machine.os,
  });
  return (
    <Dialog
      title={words.shell.about}
      closeLabel={words.common.close}
      variant="about"
      onDismiss={onDismiss}
      bar={
        <Button variant="primary" onClick={onDismiss}>
          {words.common.close}
        </Button>
      }
    >
      <div className="kit-about">
        <div className="kit-about__brand">
          <LogoAnimation interactive delay={0} width={300} alt={NAME} />
        </div>
        <div className="kit-about__desc">
          <h3 className="kit-about__name">{NAME}</h3>
          <span className="small muted" style={{ maxWidth: 460 }}>
            {text.tagline}
          </span>
          <span className="kit-author small muted">
            {text.creator}:{" "}
            <Avatar
              src={`${profile(AUTHOR.login)}.png`}
              initials={initials(AUTHOR.name)}
              size={18}
              className="kit-author__av"
              aria-hidden
            />{" "}
            <Page className="kit-author__a" address={profile(AUTHOR.login)}>
              {AUTHOR.name}
            </Page>
          </span>
          <div className="kit-links">
            <Page address={ABOUT_PAGE}>{text.about}</Page>
            <Page address={`${REPOSITORY}/issues/new?${report}`}>{text.bug}</Page>
            <Page address={guideOf(language)}>{text.documentation}</Page>
            <Page address={REPOSITORY}>{text.source}</Page>
          </div>
        </div>

        <div className="kit-about__sec">
          <span className="kit-about__lbl">{text.version}</span>
          {info ? (
            <span className="kit-verline">
              <b>{text.current}:</b> {info.version} · {formatDayOfRelease(info.releasedAt)}
              <span className={classNames("sg-pill", isPrerelease ? "sg-pill--warning" : "sg-pill--success")}>
                {text.channels[isPrerelease ? "Prerelease" : "Stable"]}
              </span>
            </span>
          ) : null}
          <UpdateCard />
        </div>

        <div className="kit-about__sec">
          <span className="kit-about__lbl">{text.supportTitle}</span>
          <div className="kit-sup">
            <span className="kit-sup__text">
              {text.supportText.map((paragraph) => (
                <p key={paragraph}>
                  {paragraph.split(NAME).flatMap((part, index) =>
                    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one sentence never move
                    index ? [<b key={index}>{NAME}</b>, part] : [part],
                  )}
                </p>
              ))}
              <span className="kit-sup__sig">- {text.signature} -</span>
              <span className="kit-sup__ways">
                {WAYS.map(({ name, icon, address }) => (
                  <Page key={name} className="sg-btn sg-btn--primary sg-btn--sm" address={address}>
                    <Icon name={icon} size={16} />
                    {name}
                    <Icon name="open" size={14} />
                  </Page>
                ))}
              </span>
            </span>
            <button
              type="button"
              className="kit-heart"
              aria-label={text.heart}
              title={text.heart}
              onClick={() => void shell.openPage(SPONSOR)}
            >
              <Icon name="heart-filled" size={160} />
            </button>
          </div>
        </div>

        <div className="kit-about__sec">
          <span className="kit-about__lbl">{text.credits}</span>
          {CREDITS.map(({ role, people }) => (
            <div key={role} className="kit-credit">
              <span className="kit-credit__role">{text.roles[role]}</span>
              <span className="kit-credit__people">
                {people.map((person: Person) => (
                  <Page key={person.login} className="kit-person" address={profile(person.login)}>
                    <Avatar
                      src={`${profile(person.login)}.png`}
                      initials={initials(person.name)}
                      size={36}
                      aria-hidden
                    />
                    <span className="kit-person__t">
                      <span className="kit-person__n">{person.name}</span>
                      <span className="kit-person__u">@{person.login}</span>
                    </span>
                  </Page>
                ))}
              </span>
            </div>
          ))}
        </div>

        <div className="kit-about__foot">
          <Page address={`${REPOSITORY}/blob/main/LICENSE`}>
            © {new Date().getFullYear()} {AUTHOR.name}
          </Page>
        </div>
      </div>
    </Dialog>
  );
}

/** A link that opens in the browser of the user; the web view must not leave the app. */
function Page({ address, children, ...rest }: ComponentProps<"a"> & { address: string }) {
  const { shell } = useServices();
  return (
    <a
      href={address}
      title={address}
      onClick={(event) => {
        event.preventDefault();
        void shell.openPage(address);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
