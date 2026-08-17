import { useMutation } from "@tanstack/react-query";
import { message } from "antd";
import { createOrder } from "../lib/api/orders";
import { ApiError } from "../lib/api/client";

export function useCreateOrder() {
  return useMutation({
    mutationFn: createOrder,
    onError: (error) => {
      if (error instanceof ApiError) message.error(error.message);
    },
  });
}
