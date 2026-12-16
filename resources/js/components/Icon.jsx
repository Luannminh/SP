import arrowCounterclockwise from 'bootstrap-icons/icons/arrow-counterclockwise.svg?inline';
import arrowLeft from 'bootstrap-icons/icons/arrow-left.svg?inline';
import arrowRight from 'bootstrap-icons/icons/arrow-right.svg?inline';
import boxes from 'bootstrap-icons/icons/boxes.svg?inline';
import boxSeam from 'bootstrap-icons/icons/box-seam.svg?inline';
import cart from 'bootstrap-icons/icons/cart3.svg?inline';
import cartCheckFill from 'bootstrap-icons/icons/cart-check-fill.svg?inline';
import cartPlus from 'bootstrap-icons/icons/cart-plus.svg?inline';
import check from 'bootstrap-icons/icons/check-lg.svg?inline';
import chevronLeft from 'bootstrap-icons/icons/chevron-left.svg?inline';
import chevronRight from 'bootstrap-icons/icons/chevron-right.svg?inline';
import clipboardCheck from 'bootstrap-icons/icons/clipboard-check.svg?inline';
import dash from 'bootstrap-icons/icons/dash.svg?inline';
import facebook from 'bootstrap-icons/icons/facebook.svg?inline';
import grid from 'bootstrap-icons/icons/grid.svg?inline';
import image from 'bootstrap-icons/icons/image.svg?inline';
import instagram from 'bootstrap-icons/icons/instagram.svg?inline';
import layers from 'bootstrap-icons/icons/layers.svg?inline';
import person from 'bootstrap-icons/icons/person.svg?inline';
import plus from 'bootstrap-icons/icons/plus.svg?inline';
import receipt from 'bootstrap-icons/icons/receipt.svg?inline';
import search from 'bootstrap-icons/icons/search.svg?inline';
import shieldCheck from 'bootstrap-icons/icons/shield-check.svg?inline';
import truck from 'bootstrap-icons/icons/truck.svg?inline';
import x from 'bootstrap-icons/icons/x-lg.svg?inline';
import youtube from 'bootstrap-icons/icons/youtube.svg?inline';

const icons = {
    arrowCounterclockwise, arrowLeft, arrowRight, boxes, boxSeam, cart, cartCheckFill, cartPlus, check,
    chevronLeft, chevronRight, clipboardCheck, dash, facebook, grid, image,
    instagram, layers, person, plus, receipt, search, shieldCheck, truck, x, youtube,
};

export default function Icon({ name }) {
    return (
        <span
            className="dt-icon"
            style={{ '--dt-icon-image': `url("${icons[name]}")` }}
            aria-hidden="true"
        />
    );
}
