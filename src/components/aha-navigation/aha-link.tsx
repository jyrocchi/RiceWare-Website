"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { ahaDestinations } from "./aha-cards";
import { useAhaNavigationContext } from "./aha-navigation-provider";

type AhaLinkProps = Omit<ComponentProps<typeof Link>, "onNavigate" | "replace" | "scroll"> & { closeMenu?: () => void };

function getDestination(link: HTMLAnchorElement) {
  const url = new URL(link.href);
  if (url.origin !== window.location.origin || url.search || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  return ahaDestinations.find(({ href }) => href === `${url.pathname}${url.hash}`);
}

export function AhaLink({ onClick, onFocus, onPointerEnter, onPointerLeave, onPointerDown, closeMenu, ...props }: AhaLinkProps) {
  const { navigate, prepareIntent } = useAhaNavigationContext();
  const prepare = (link: HTMLAnchorElement, intent: Parameters<typeof prepareIntent>[1]) => {
    const destination = getDestination(link);
    if (destination) prepareIntent(destination, intent);
  };
  return <Link {...props} prefetch={false} onFocus={(event) => {
    onFocus?.(event);
    if (!event.defaultPrevented && event.currentTarget.matches(":focus-visible")) prepare(event.currentTarget, "focus");
  }} onPointerEnter={(event) => {
    onPointerEnter?.(event);
    if (!event.defaultPrevented && event.pointerType !== "touch") prepare(event.currentTarget, "hover");
  }} onPointerLeave={(event) => {
    onPointerLeave?.(event);
    if (!event.defaultPrevented && event.pointerType !== "touch") prepare(event.currentTarget, "leave");
  }} onPointerDown={(event) => {
    onPointerDown?.(event);
    if (!event.defaultPrevented && event.pointerType === "touch") prepare(event.currentTarget, "touch");
  }} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const destination = getDestination(event.currentTarget);
    if (destination) navigate(event, destination, closeMenu);
  }} />;
}
