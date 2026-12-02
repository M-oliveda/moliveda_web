import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

describe("form controls", () => {
  it("labels an input and a textarea inside fields", () => {
    render(
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Your name</FieldLabel>
          <Input
            id="name"
            aria-invalid
            aria-describedby="name-error"
          />
          <FieldError id="name-error">Enter your name.</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="message">Message</FieldLabel>
          <Textarea
            id="message"
            aria-describedby="message-help"
          />
          <FieldDescription id="message-help">
            At least 10 characters.
          </FieldDescription>
        </Field>
      </FieldGroup>
    );

    const name = screen.getByRole("textbox", { name: "Your name" });
    expect(name).toHaveAttribute("data-slot", "input");
    expect(name).toHaveAccessibleDescription("Enter your name.");
    expect(
      screen.getByRole("textbox", { name: "Message" })
    ).toHaveAccessibleDescription("At least 10 characters.");
    expect(screen.getAllByRole("group")).toHaveLength(2);
  });

  it("renders no error element without a message", () => {
    const { container } = render(
      <>
        <FieldError />
        <FieldError>{null}</FieldError>
        <FieldError>{""}</FieldError>
      </>
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders a plain label", () => {
    render(
      <Label>
        Email
        <input type="email" />
      </Label>
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
  });

  it("names the spinner and hides the skeleton from assistive technology", () => {
    const { container } = render(
      <>
        <Spinner label="Sending" />
        <Skeleton className="h-4" />
      </>
    );
    expect(screen.getByRole("status", { name: "Sending" })).toBeInTheDocument();
    expect(container.querySelector("[data-slot=skeleton]")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });
});

describe("Table", () => {
  it("renders a captioned table with row headers", async () => {
    const {
      Table,
      TableBody,
      TableCaption,
      TableCell,
      TableHead,
      TableHeader,
      TableRow,
    } = await import("@/components/ui/table");
    render(
      <Table regionLabel="Storage table">
        <TableCaption>Storage</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Name</TableHead>
            <TableHead scope="col">Duration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row">theme</TableHead>
            <TableCell>Until cleared</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const table = screen.getByRole("table", { name: "Storage" });
    expect(table).toHaveAttribute("data-slot", "table");
    expect(
      screen.getByRole("region", { name: "Storage table" })
    ).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("rowheader", { name: "theme" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "Until cleared" })).toBeVisible();
  });
});
