import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { FileDrop } from "@/components/shared/file-drop";
import { MonthYearInput } from "@/components/shared/month-year-input";
import { Steps } from "@/components/shared/steps";
import { pdfFile } from "@/test/files";
import { renderWithApp } from "@/test/render";

describe("MonthYearInput", () => {
  it("gives a date only once both month and year are chosen", async () => {
    const onChange = vi.fn();
    const { user } = renderWithApp(<MonthYearInput label="Started" value="" onChange={onChange} />);
    await user.selectOptions(screen.getByLabelText("Started: month"), "April");
    expect(onChange).toHaveBeenLastCalledWith("");
    await user.selectOptions(screen.getByLabelText("Started: year"), "2015");
    expect(onChange).toHaveBeenLastCalledWith("2015-04-01");
  });

  it("starts from a saved date and offers no years in the future", () => {
    renderWithApp(<MonthYearInput label="Ended" value="2019-11-01" onChange={() => {}} />);
    expect(screen.getByLabelText("Ended: month")).toHaveValue("11");
    const years = within(screen.getByLabelText("Ended: year")).getAllByRole("option").map((option) => option.textContent);
    expect(years[1]).toBe(String(new Date().getFullYear()));
  });
});

describe("ConfirmButton", () => {
  it("stays open when the action fails, so it can be tried again", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
    const { user } = renderWithApp(
      <ConfirmButton title="Delete it?" description="For good." confirm="Yes, delete it" onConfirm={onConfirm}>
        Delete
      </ConfirmButton>,
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const question = await screen.findByRole("alertdialog", { name: "Delete it?" });
    await user.click(within(question).getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() => expect(within(question).getByRole("button", { name: "Yes, delete it" })).toBeEnabled());
    expect(question).toBeInTheDocument();
    await user.click(within(question).getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });
});

describe("Steps", () => {
  it("says which step this is and which are done", () => {
    renderWithApp(<Steps label="Steps" steps={["One", "Two", "Three"]} current={1} />);
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("One(done)");
    expect(items[1]).toHaveAttribute("aria-current", "step");
  });
});

describe("FileDrop", () => {
  it("takes a dropped file and shows it's busy while uploading", () => {
    const onFile = vi.fn();
    const props = { accept: ".pdf", extensions: ["pdf"], maxBytes: 1000, kind: "PDF", label: "Choose a PDF", onFile };
    const { rerender } = renderWithApp(<FileDrop {...props} />);
    const area = screen.getByText(/You can also drag the file here/).parentElement!;
    fireEvent.dragOver(area);
    expect(area).toHaveClass("border-primary");
    const file = pdfFile();
    fireEvent.drop(area, { dataTransfer: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);

    rerender(<FileDrop {...props} busy error="The CV can be at most 5 MB." />);
    expect(screen.getByLabelText("Uploading…")).toBeDisabled();
    expect(screen.getByText("The CV can be at most 5 MB.")).toBeInTheDocument();
  });
});
