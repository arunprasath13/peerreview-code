import axios from "axios";

export const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { msg?: unknown; message?: unknown }
      | undefined;

    const message =
      typeof data?.msg === "string"
        ? data.msg
        : typeof data?.message === "string"
          ? data.message
          : "";

    return message || fallback;
  }

  return fallback;
};
