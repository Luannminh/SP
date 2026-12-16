export default function StoreBrand({ onHome }) {
    return (
        <a className="dt-brand" href="/" onClick={onHome} aria-label="DT GROUP, trang chủ">
            <img className="dt-brand__icon" src="/image/icon/logo_1.png" alt="" />
            <span className="dt-brand__wordmark">DT GROUP<small>Tinh hoa yến Việt</small></span>
        </a>
    );
}
