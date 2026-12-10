export function HoleId({ pid }: { pid: number }) {
    return <strong className="hole-id">#{pid}</strong>;
}

export function TextWithHoleIds({ text, barePid = false }: { text: string; barePid?: boolean }) {
    if (barePid && /^\d+$/.test(text)) return <strong className="hole-id">{text}</strong>;
    return text.split(/(#\d{5,})/g).map((part, index) =>
        index % 2 === 0 ? (
            part
        ) : (
            <strong className="hole-id" key={index}>
                {part}
            </strong>
        ),
    );
}
