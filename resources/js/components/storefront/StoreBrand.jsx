export default function StoreBrand({ onHome }) {
    return (
        <a className="dt-brand tg-brand" href="/" onClick={onHome} aria-label="Trương Gia Yến, trang chủ">
            <svg className="tg-brand__mark" viewBox="0 0 48 48" aria-hidden="true">
                <path d="M8 33c5-8 10-12 16-12s11 4 16 12M12 37c4-4 8-6 12-6s8 2 12 6M16 40h16" />
                <path d="M18 15c2-4 5-6 9-6-1 4-4 7-8 8m6-5c3 0 5 1 7 4-3 1-6 0-8-2" />
                <circle cx="24" cy="24" r="21" />
            </svg>
            <span className="dt-brand__wordmark">Trương Gia Yến<small>YẾN SÀO KHÁNH HÒA</small></span>
        </a>
    );
}
