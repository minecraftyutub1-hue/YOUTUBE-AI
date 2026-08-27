/**
 * Safe API response wrapper for YouTube AI
 * Prevents "Unexpected token '<', '<!doctype' is not valid JSON" parsing crashes
 */
export async function safeFetchJson<T = any>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
    });

    const contentType = res.headers.get("content-type") || "";
    let data: any = null;

    if (contentType.includes("application/json")) {
      try {
        data = await res.json();
      } catch (jsonErr) {
        console.warn("JSON parse error:", jsonErr);
        data = { error: "Google AI javobini o‘qishda xatolik." };
      }
    } else {
      // Non-JSON or HTML response (e.g. 503 gateway html page)
      const rawText = await res.text();
      console.warn("Received non-JSON response from", url, rawText.slice(0, 150));
      data = {
        error: "Google AI xizmati hozir juda band. Iltimos, qayta urinib ko‘ring.",
        isBusy: true,
      };
    }

    return {
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch (err: any) {
    console.error("Network / Fetch error:", err);
    return {
      ok: false,
      status: 0,
      data: {
        error: "Tarmoq bilan aloqada xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.",
        isBusy: true,
      } as any,
    };
  }
}
