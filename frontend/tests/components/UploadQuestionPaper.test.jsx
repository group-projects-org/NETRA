import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UploadQuestionPaper from "../../src/components/examiner/UploadQuestionPaper";

function addQuestion(text) {
  fireEvent.change(screen.getByPlaceholderText(/type the question clearly/i), { target: { value: text } });
  ["A", "B", "C", "D"].forEach((letter) =>
    fireEvent.change(screen.getByPlaceholderText(`Enter option ${letter}`), { target: { value: `Answer ${letter}` } })
  );
  fireEvent.click(screen.getByRole("button", { name: /mark option A as correct/i }));
  fireEvent.click(screen.getByRole("button", { name: /add question/i }));
}

describe("UploadQuestionPaper", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<UploadQuestionPaper embedded />);
  });

  it("confirms that a question was added", () => {
    addQuestion("First");
    expect(screen.getByRole("status")).toHaveTextContent("Question added to this assignment.");
  });

  it("keeps questions separate after one is deleted and another added", () => {
    addQuestion("First");
    addQuestion("Second");
    fireEvent.click(screen.getByRole("button", { name: "Remove question 1" }));
    addQuestion("Third");

    fireEvent.click(screen.getByRole("button", { name: "Remove question 2" }));

    expect(screen.getByText("Second")).toBeInTheDocument();
    expect(screen.queryByText("Third")).not.toBeInTheDocument();
  });

  it("asks for the missing options before asking for different ones", () => {
    fireEvent.click(screen.getByRole("button", { name: /add question/i }));
    expect(screen.getByText("Fill in all four answer options.")).toBeInTheDocument();
  });

  it("shows search matches after adding a question on a later page", () => {
    for (let i = 1; i <= 5; i += 1) addQuestion(`Optics ${i}`);
    fireEvent.change(screen.getByLabelText("Search saved questions"), { target: { value: "optics" } });
    addQuestion("Gravity");

    expect(screen.getByText("Optics 1")).toBeInTheDocument();
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });

  it("brings the form into view when editing a question", () => {
    addQuestion("First");
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(scrollIntoView).toHaveBeenCalled();
  });
});

describe("UploadQuestionPaper marks", () => {
  const blueprint = { code: "BP-1", examination: "Entrance Exam", subject: "Physics", required: 2, deadline: "10 Jan 2027" };
  const marks = () => screen.getByDisplayValue("Medium").closest("form").querySelector('input[type="number"]');

  it("starts from the assignment's marks per question", () => {
    render(<UploadQuestionPaper embedded blueprint={{ ...blueprint, marksMode: "UNIFORM", marksPerQuestion: 4 }} />);
    expect(marks()).toHaveValue(4);
  });

  it("follows the difficulty when the assignment marks by difficulty", () => {
    render(<UploadQuestionPaper embedded blueprint={{ ...blueprint, marksMode: "DIFFICULTY_BASED", easyMarks: 1, mediumMarks: 2, hardMarks: 5 }} />);
    const input = marks();
    expect(input).toHaveValue(2);
    fireEvent.change(screen.getByDisplayValue("Medium"), { target: { value: "Hard" } });
    expect(input).toHaveValue(5);
  });
});
