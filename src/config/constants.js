export const ROLES = ["user", "operator", "admin"];

export const CATEGORIES = ["Fruit", "Vegetable", "Rice & Grain", "Fish", "Honey & Dairy", "Spice"];

export const BATCH_STATUSES = ["open", "dispatched", "delivered", "cancelled"];
export const ORDER_STATUSES = ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"];
export const PAYMENT_STATES = ["unpaid", "paid", "refund_pending"];
export const TRANSACTION_STATUSES = ["VALID", "FAILED", "CANCELLED"];

// Who can move a batch to which status (delivered and cancelled are final).
export const BATCH_TRANSITIONS = {
  open: ["dispatched", "cancelled"],
  dispatched: ["delivered"],
};

export const DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapai Nawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur",
  "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokathi", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram",
  "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur",
  "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali",
  "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur",
  "Sherpur", "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];
