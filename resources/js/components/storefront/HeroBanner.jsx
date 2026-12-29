import { useEffect, useState } from 'react';
import Icon from '../Icon';

export default function HeroBanner({ slides, onShop }) {
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const slide = slides[active];

    useEffect(() => {
        if (paused || slides.length < 2) return undefined;
        const timer = window.setInterval(() => setActive(index => (index + 1) % slides.length), 5000);
        return () => window.clearInterval(timer);
    }, [paused, slides.length]);

    function changeSlide(step) {
        setActive(index => (index + step + slides.length) % slides.length);
    }

    return (
        <section id="khuyen-mai" className={`dt-hero${slide.artwork ? ' dt-hero--artwork' : ''}`} aria-label="Banner DT GROUP"
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
            }}>
            <div className="dt-hero__slides" aria-live="off">
                <div className="dt-hero__slide" key={slide.id}>
                    {slide.artwork ? <>
                        <h1 className="visually-hidden">{slide.title}</h1>
                        <img className="dt-hero__artwork" src={slide.image} alt={slide.alt || slide.title} fetchPriority="high" width="2164" height="727" />
                    </> : <div className="dt-hero__feature">
                        <div><h1>{slide.title}</h1>{slide.description && <p>{slide.description}</p>}</div>
                        <img src={slide.image} alt={slide.alt || slide.title} />
                    </div>}
                </div>
            </div>
            {slide.button && <button className="dt-hero__cta dt-button" type="button" onClick={() => onShop(slide.category ?? '')}>
                {slide.button} <Icon name="arrowRight" />
            </button>}
            {slides.length > 1 && <>
                <button className="dt-hero__arrow dt-hero__arrow--previous" type="button" aria-label="Banner trước" onClick={() => changeSlide(-1)}><Icon name="chevronLeft" /></button>
                <button className="dt-hero__arrow dt-hero__arrow--next" type="button" aria-label="Banner tiếp theo" onClick={() => changeSlide(1)}><Icon name="chevronRight" /></button>
                <div className="dt-hero__dots" role="group" aria-label="Chọn banner">
                    {slides.map((item, index) => <button key={item.id} type="button" className={index === active ? 'is-active' : ''} aria-label={`Đến banner ${index + 1}`} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)} />)}
                </div>
            </>}
        </section>
    );
}
