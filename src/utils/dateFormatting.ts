const timeZone = process.env.APP_TIME_ZONE ?? "Africa/Lagos";

const dateFormatter = new Intl.DateTimeFormat("en-GB-u-nu-latn", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hourCycle: "h23"
});

const formatDateForAppTimeZone = (date: Date): string => {
    const parts = dateFormatter.formatToParts(date);
    const getPart = (type: Intl.DateTimeFormatPartTypes): string => {
        const value = parts.find((part) => part.type === type)?.value;
        if (!value) {
            throw new Error(`Missing ${type} date part`);
        }
        return value;
    };

    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");
    const hour = getPart("hour");
    const minute = getPart("minute");
    const second = getPart("second");
    const millisecond = getPart("fractionalSecond");
    const localAsUtc = Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second),
        Number(millisecond)
    );
    const offsetMinutes = Math.round((localAsUtc - date.getTime()) / 60_000);
    const offsetSign = offsetMinutes >= 0 ? "+" : "-";
    const absoluteOffset = Math.abs(offsetMinutes);
    const offsetHours = String(Math.floor(absoluteOffset / 60)).padStart(2, "0");
    const offsetRemainder = String(absoluteOffset % 60).padStart(2, "0");

    return `${year}-${month}-${day}T${hour}:${minute}:${second}.${millisecond}${offsetSign}${offsetHours}:${offsetRemainder}`;
};

export { formatDateForAppTimeZone };
