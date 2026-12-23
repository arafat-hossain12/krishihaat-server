import { asyncHandler } from "../../utils/asyncHandler.js";
import { primaryClientUrl } from "../../config/index.js";
import * as service from "./payment.service.js";

const client = (path) => `${primaryClientUrl()}${path}`;

// SSLCommerz posts the buyer's browser here; we answer with a redirect back to the web app.
export const success = asyncHandler(async (req, res) => {
  const { tranId } = req.params;
  const { outcome, order } = await service.handleSuccess(tranId, req.body || {});
  if (outcome === "paid") return res.redirect(303, client(`/payment/success?tranId=${tranId}`));
  if (outcome === "soldout") return res.redirect(303, client(`/payment/success?tranId=${tranId}&soldout=1`));
  return res.redirect(303, client(`/payment/fail?${order ? `batchId=${order.batchId}&` : ""}reason=invalid`));
});

const failure = (status, page) =>
  asyncHandler(async (req, res) => {
    const order = await service.handleFailure(req.params.tranId, status);
    res.redirect(303, client(`/payment/${page}${order ? `?batchId=${order.batchId}` : ""}`));
  });

export const fail = failure("FAILED", "fail");
export const cancel = failure("CANCELLED", "cancel");

export const mine = asyncHandler(async (req, res) => res.json(await service.myPayments(req.user.email)));
