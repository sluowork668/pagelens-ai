import { render, screen } from "@testing-library/react";
import RenderQA from "./components/RenderQA";

test("shows the server passage with its original page", () => {
  render(<RenderQA conversation={[{question:"Where?", answer:"Boston",
    sources:[{id:1, page:7, text:"The office is in Boston."}]}]} />);
  expect(screen.getByText(/Page 7/)).toBeInTheDocument();
  expect(screen.getByText("The office is in Boston.")).toBeInTheDocument();
});
