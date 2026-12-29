// The logo leads to the home page, which is outside this site: its address must not get the guide's before it.
import Logo from "@theme/Logo";

export default function NavbarLogo() {
  return (
    <Logo
      className="navbar__brand"
      imageClassName="navbar__logo"
      titleClassName="navbar__title text--truncate"
      {...{ autoAddBaseUrl: false }}
    />
  );
}
