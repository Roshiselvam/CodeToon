export function getDisplayName(user) {
  const fullName = user?.user_metadata?.full_name;
  if (fullName) return fullName;

  const email = user?.email || "";
  return email.split("@")[0] || "Student";
}

export function getInitials(name) {
  return (
    name
      .trim()
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "S"
  );
}