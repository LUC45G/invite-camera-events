import postgres from "postgres";

export function createSql(connectionString: string) {
  return postgres(connectionString, {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    types: {
      // Keep the ISO strings consumed by the existing API and UI.
      timestamp: {
        to: 1184,
        from: [1114, 1184],
        serialize: (value: string) => value,
        parse: (value: string) => new Date(value).toISOString(),
      },
    },
  });
}
