import { apiRequest } from "../api";
import { supportApi } from "../support.api";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));
const mocked = apiRequest as jest.Mock;
beforeEach(() => mocked.mockReset());

describe("supportApi", () => {
  test("list with status adds the query and unwraps data", async () => {
    mocked.mockResolvedValue({ success: true, data: [{ id: 1 }] });
    const res = await supportApi.list("open");
    expect(mocked.mock.calls[0][0]).toBe("/api/v1/support/tickets?status=open");
    expect(res).toEqual([{ id: 1 }]);
  });

  test("list without status has no query string", async () => {
    mocked.mockResolvedValue({ data: [] });
    await supportApi.list();
    expect(mocked.mock.calls[0][0]).toBe("/api/v1/support/tickets");
  });

  test("get fetches one ticket", async () => {
    mocked.mockResolvedValue({ data: { id: 7, messages: [] } });
    const res = await supportApi.get(7);
    expect(mocked.mock.calls[0][0]).toBe("/api/v1/support/tickets/7");
    expect(res.id).toBe(7);
  });

  test("create posts multipart FormData", async () => {
    mocked.mockResolvedValue({ data: { id: 1 } });
    const file = new File(["x"], "a.png", { type: "image/png" });
    await supportApi.create({ topic: "billing", subject: "S", message: "M", attachment: file });
    const [path, opts] = mocked.mock.calls[0];
    expect(path).toBe("/api/v1/support/tickets");
    expect(opts.method).toBe("POST");
    expect(opts.body).toBeInstanceOf(FormData);
    expect(opts.body.get("topic")).toBe("billing");
    expect(opts.body.get("subject")).toBe("S");
    expect(opts.body.get("message")).toBe("M");
    expect((opts.body.get("attachment") as File).name).toBe("a.png");
  });

  test("create omits attachment when absent", async () => {
    mocked.mockResolvedValue({ data: {} });
    await supportApi.create({ topic: "t", subject: "s", message: "m" });
    expect(mocked.mock.calls[0][1].body.has("attachment")).toBe(false);
  });

  test("reply posts JSON body", async () => {
    mocked.mockResolvedValue({ data: { id: 7 } });
    await supportApi.reply(7, "hello");
    expect(mocked).toHaveBeenCalledWith("/api/v1/support/tickets/7/messages", {
      method: "POST",
      body: JSON.stringify({ body: "hello" }),
    });
  });

  test("attachmentUrl is absolute", () => {
    expect(supportApi.attachmentUrl(7, 3)).toMatch(/^https?:\/\/.+\/api\/v1\/support\/tickets\/7\/messages\/3\/attachment$/);
  });
});
