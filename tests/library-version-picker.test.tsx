import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import LibraryVersionPicker from "../components/LibraryVersionPicker";
import messages from "../messages/en.json";

const state = vi.hoisted(() => ({
  libraryVersion: "6.0.0",
  pathname: "/documentation/6.0.0/plot",
  push: vi.fn(),
  setLibraryVersion: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: state.push }),
}));

vi.mock("../components/usePersistentLibraryVersion", () => ({
  usePersistentLibraryVersion: () => ({
    libraryVersion: state.libraryVersion,
    setLibraryVersion: state.setLibraryVersion,
  }),
}));

beforeEach(() => {
  state.pathname = "/documentation/6.0.0/plot";
  window.history.pushState({}, "", "/");
  state.push.mockClear();
  state.setLibraryVersion.mockClear();
});

test("version picker marks the latest release", () => {
  render(<LibraryVersionPicker />);

  expect(
    screen.getByRole("option", { name: "6.0.0 (latest)" }),
  ).toBeTruthy();
  expect(screen.getByRole("option", { name: "5.4.0" })).toBeTruthy();
});

test("version picker navigates to the selected canonical route", () => {
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.setLibraryVersion).toHaveBeenCalledWith("5.4.0");
  expect(state.push).toHaveBeenCalledWith("/documentation/5.4.0/plot");
});

test("version picker persists globally without leaving unrelated pages", () => {
  state.pathname = "/usage";
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.setLibraryVersion).toHaveBeenCalledWith("5.4.0");
  expect(state.push).not.toHaveBeenCalled();
});

test("version picker preserves playground query values", () => {
  state.pathname = "/playground/6.0.0";
  window.history.pushState({}, "", "/playground/6.0.0?input=%5B%5B1%2C2%5D%5D&options=%7B%7D");
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.push).toHaveBeenCalledWith(
    "/playground/5.4.0?input=%5B%5B1%2C2%5D%5D&options=%7B%7D",
  );
});

test("a guide the version lacks opens its index with a note", () => {
  state.pathname = "/documentation/6.0.0/heatmap";
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.push).toHaveBeenCalledWith("/documentation/5.4.0?unavailable=heatmap");
});

test("version picker keeps the reader's place on the same page", () => {
  window.history.pushState({}, "", "/documentation/6.0.0/plot#settings-width");
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.push).toHaveBeenCalledWith("/documentation/5.4.0/plot#settings-width");
});

test("a guide the version lacks drops the fragment with the page", () => {
  state.pathname = "/documentation/6.0.0/heatmap";
  window.history.pushState({}, "", "/documentation/6.0.0/heatmap#heatmap-spec-rows");
  render(<LibraryVersionPicker />);

  fireEvent.change(screen.getByLabelText(messages.documentation.versionLabel), {
    target: { value: "5.4.0" },
  });

  expect(state.push).toHaveBeenCalledWith("/documentation/5.4.0?unavailable=heatmap");
});
