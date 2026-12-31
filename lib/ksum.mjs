export const KSUM_DIRECTORY = "https://startups.startupmission.in/startups";

export const KERALA_DISTRICTS = [
  "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam",
  "Kottayam", "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta",
  "Thiruvananthapuram", "Thrissur", "Wayanad",
];

export function field(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function isKsumProfile(value) {
  return /^https:\/\/startups\.startupmission\.in\/startups\/[A-Za-z0-9-]+$/.test(value);
}

export function validateStartupRequest(body) {
  const name = field(body.name, 120);
  const district = field(body.district, 40);
  const sector = field(body.sector, 80);
  const ksum_uid = field(body.ksumUid, 100).toUpperCase().replace(/\s*\/\s*/g, "/");
  const work_email = field(body.workEmail, 254).toLowerCase();
  const note = field(body.note, 1500);

  if (!name || !KERALA_DISTRICTS.includes(district) || !/^[A-Z0-9][A-Z0-9./ -]{2,99}$/.test(ksum_uid)) {
    return {error: "Enter the startup name, Kerala district and KSUM Unique ID."};
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(work_email)) {
    return {error: "Enter a valid work email so the reviewer can contact you."};
  }
  return {record: {kind: "startup", name, district, sector, ksum_uid, work_email, note}};
}
