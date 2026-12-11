import React, { useState, useEffect, useRef } from 'react';

interface Review {
  stars: number;
  text: string;
  name: string;
  location: string;
}

const reviewsData: Review[] = [
  {
    stars: 5,
    text: "Great quality and totally worth the price! I really loved the Super Avengers t-shirt, fast responses, and on-time delivery with proactive call updates. This is my second purchase from Aazhi — thank you for the wonderful service!",
    name: "Navitha Ulaghanathan",
    location: "Kanchipuram, Tamil Nadu",
  },
  {
    stars: 5,
    text: "Received the parcel and the quality of the dress is really good. This is the second time I'm purchasing from Aazhi, and I'm very happy with the quality. Please bring more colours and designs — looking forward to purchasing more!",
    name: "Saranya",
    location: "Chennai, Tamil Nadu",
  },
  {
    stars: 5,
    text: "Dresses are superb, cloth is so soft, I just loved it. Ordered for my daughter, she liked it a lot.",
    name: "Faisal Akram",
    location: "Telangana",
  },
  {
    stars: 5,
    text: "Parcel received, material is so soft and excellent quality. Fits perfectly too, no complaints at all. Will order more soon.",
    name: "Kavya Sundar",
    location: "Bengaluru, Karnataka",
  },
];

const SocialFeed: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Adjust visible cards based on screen size (1 mobile, 2 tablet, 3 desktop)
  useEffect(() => {
    const updateVisibleCount = () => {
      if (window.innerWidth < 768) {
        setVisibleCount(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };

    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  const maxIndex = Math.max(0, reviewsData.length - visibleCount);

  // Keep currentIndex valid if screen resizes
  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [maxIndex, currentIndex]);

  // Auto-advance every 5 seconds unless hovered/touched
  useEffect(() => {
    if (isPaused || maxIndex === 0) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, maxIndex]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setIsPaused(false);
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 50) handleNext();
    if (diff < -50) handlePrev();
    touchStartX.current = null;
  };

  return (
    <section className="py-20 md:py-28 bg-gradient-to-b from-white to-gray-50/50">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <span className="text-xs md:text-sm uppercase tracking-[0.2em] text-primary/70 font-semibold mb-3 inline-block">
            Happy Families
          </span>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-light text-foreground font-heading max-w-2xl mx-auto">
            What Mamas Are Saying
          </h2>
          <div className="w-16 h-0.5 bg-primary/30 mx-auto mt-4"></div>
        </div>

        {/* Carousel Wrapper */}
        <div
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Left Arrow */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous review"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 shadow-md text-gray-700 hover:text-primary hover:border-primary/40 transition-all absolute -left-3 lg:-left-5 top-1/2 -translate-y-1/2 z-20"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Viewport */}
          <div className="overflow-hidden py-4 -mx-3 px-1">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{
                transform: `translateX(-${currentIndex * (100 / visibleCount)}%)`,
              }}
            >
              {reviewsData.map((review, i) => (
                <div
                  key={i}
                  className="flex-shrink-0 px-3"
                  style={{ width: `${100 / visibleCount}%` }}
                >
                  <div className="group relative h-full flex flex-col justify-between bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                    <div>
                      {/* Stars */}
                      <div className="flex gap-0.5 mb-4 relative z-10">
                        {[...Array(5)].map((_, idx) => (
                          <svg
                            key={idx}
                            className={`w-4 h-4 ${idx < review.stars ? 'text-amber-400' : 'text-gray-200'}`}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>

                      {/* Large Quote Icon */}
                      <div className="absolute top-10 left-6 font-serif text-7xl text-primary/10 group-hover:text-primary/15 transition-colors select-none pointer-events-none">
                        "
                      </div>

                      {/* Review Text */}
                      <p className="text-sm md:text-base leading-relaxed text-gray-600 italic relative z-10">
                        "{review.text}"
                      </p>
                    </div>

                    {/* Author & Location */}
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <p className="text-sm font-semibold text-gray-800">{review.name}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p className="text-xs text-gray-400">{review.location}</p>
                      </div>
                    </div>

                    {/* Decorative bottom line */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 group-hover:w-1/3 h-0.5 bg-primary/30 transition-all duration-300 rounded-full"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next review"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 shadow-md text-gray-700 hover:text-primary hover:border-primary/40 transition-all absolute -right-3 lg:-right-5 top-1/2 -translate-y-1/2 z-20"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Pagination Dots & Mobile Controls */}
        <div className="flex items-center justify-center gap-4 mt-6">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous review"
            className="sm:hidden p-2 rounded-full border border-gray-200 text-gray-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentIndex === idx ? 'w-6 bg-primary' : 'w-2 bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next review"
            className="sm:hidden p-2 rounded-full border border-gray-200 text-gray-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
};

export default SocialFeed;