import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

describe("Alert", () => {
  it("is an alert by default", () => {
    render(
      <Alert variant="destructive">
        <AlertTitle>Check the highlighted fields.</AlertTitle>
        <AlertDescription>Two fields need attention.</AlertDescription>
      </Alert>
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Check the highlighted fields."
    );
  });

  it("can be a status message", () => {
    render(
      <Alert
        role="status"
        variant="warning"
      >
        <AlertDescription>Try again in 10 minutes.</AlertDescription>
      </Alert>
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-slot", "alert");
  });

  it("uses the default variant", () => {
    render(<Alert>Notice</Alert>);
    expect(screen.getByRole("alert")).toHaveClass("border-border");
  });
});
