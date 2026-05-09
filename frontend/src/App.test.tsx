import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import App from "./App";

const mockedGet = vi.fn();
const mockedPost = vi.fn();

vi.mock("./api", () => ({
  api: {
    get: (...args: unknown[]) => mockedGet(...args),
    post: (...args: unknown[]) => mockedPost(...args),
  },
}));

vi.mock("recharts", () => {
  const Mock = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    ResponsiveContainer: Mock,
    LineChart: Mock,
    BarChart: Mock,
    PieChart: Mock,
    Pie: Mock,
    Cell: Mock,
    CartesianGrid: Mock,
    Tooltip: Mock,
    Legend: Mock,
    XAxis: Mock,
    YAxis: Mock,
    Line: Mock,
    Bar: Mock,
  };
});

describe("App", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();

    mockedGet.mockImplementation((url: string) => {
      if (url === "/components/") {
        return Promise.resolve({ data: [{ id: 1, name: "Brake Pad", component_type: "new", description: "", price: "2500.00" }] });
      }
      if (url === "/vehicles/") {
        return Promise.resolve({
          data: [
            {
              id: 1,
              vehicle_number: "MH12AB1234",
              owner_name: "Rohan",
              model: "City",
              issue_description: "Brake issue",
              is_completed: false,
              total_issue_cost: "3000.00",
            },
          ],
        });
      }
      if (url === "/vehicle-issues/") {
        return Promise.resolve({
          data: [{ id: 1, vehicle: 1, title: "Brake Inspection", details: "", selected_component: 1, selected_component_name: "Brake Pad", labor_charge: "500.00", status: "pending", total_cost: "3000.00" }],
        });
      }
      if (url === "/payments/") {
        return Promise.resolve({ data: [] });
      }
      if (url === "/revenue-stats/") {
        return Promise.resolve({ data: { daily: [], monthly: [], yearly: [] } });
      }
      return Promise.resolve({ data: [] });
    });
  });

  it("renders dashboard metrics after initial data load", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Total Vehicles")).toBeInTheDocument();
      expect(screen.getByText("Open Issues")).toBeInTheDocument();
      expect(screen.getByText("Paid Invoices")).toBeInTheDocument();
      expect(screen.getByText("Total Revenue")).toBeInTheDocument();
    });
  });

  it("switches content when sidebar menu is clicked", async () => {
    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => expect(screen.getByText("Total Vehicles")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Components" }));

    expect(screen.getByText("Component Registration & Pricing")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Component" })).toBeInTheDocument();
  });

  it("shows validation message when calculating payment without selecting vehicle", async () => {
    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => expect(screen.getByText("Total Vehicles")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Payments" }));
    await user.click(screen.getByRole("button", { name: "Calculate Amount" }));

    expect(screen.getByText("Please select a vehicle first.")).toBeInTheDocument();
    expect(mockedPost).not.toHaveBeenCalled();
  });
});
