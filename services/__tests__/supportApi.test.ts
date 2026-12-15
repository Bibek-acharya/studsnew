import { apiRequest } from "../api";
import { supportApi } from "../support.api";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));
const mocked = apiRequest as jest.Mock;
beforeEach(() => mocked.mockReset());

describe("supportApi", () => {
  test("list with status adds the query and unwraps data", async () => {
    mocked.mockResolvedValue({ success: true, message: "Tickets fetched", data: [{ id: 1 }] });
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
    const detail = {
      id: 1,
      code: "SS-1041",
      topic: "account",
      subject: "Cannot log in",
      status: "open",
      last_preview: "I cannot log in to my account",
      last_message_at: "2026-12-15T00:00:00Z",
      messages: [
        { id: 1, author_type: "student", body: "I cannot log in to my account", has_attachment: true, attachment_name: "a.png", created_at: "2026-12-15T00:00:00Z" },
      ],
    };
    mocked.mockResolvedValue({ success: true, data: detail });
    const file = new File(["x"], "a.png", { type: "image/png" });
    const created = await supportApi.create({ topic: "account", subject: "Cannot log in", message: "I cannot log in to my account", attachment: file });
    expect(created).toEqual(detail);
    const [path, opts] = mocked.mock.calls[0];
    expect(path).toBe("/api/v1/support/tickets");
    expect(opts.method).toBe("POST");
    expect(opts.body).toBeInstanceOf(FormData);
    expect(opts.body.get("topic")).toBe("account");
    expect(opts.body.get("subject")).toBe("Cannot log in");
    expect(opts.body.get("message")).toBe("I cannot log in to my account");
    expect((opts.body.get("attachment") as File).name).toBe("a.png");
  });

  test("create omits attachment when absent", async () => {
    mocked.mockResolvedValue({ data: {} });
    await supportApi.create({ topic: "privacy", subject: "Delete my data", message: "Please delete my account data" });
    expect(mocked.mock.calls[0][1].body.has("attachment")).toBe(false);
  });

  test("reply posts JSON body", async () => {
    mocked.mockResolvedValue({ success: true, message: "Reply sent", data: { id: 7 } });
    const res = await supportApi.reply(7, "hello");
    expect(res).toEqual({ id: 7 });
    expect(mocked).toHaveBeenCalledWith("/api/v1/support/tickets/7/messages", {
      method: "POST",
      body: JSON.stringify({ body: "hello" }),
    });
  });

  test("attachmentUrl is absolute", () => {
    expect(supportApi.attachmentUrl(7, 3)).toMatch(/^https?:\/\/.+\/api\/v1\/support\/tickets\/7\/messages\/3\/attachment$/);
  });
});
