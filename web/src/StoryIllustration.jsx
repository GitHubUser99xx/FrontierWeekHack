const CHAPTER_ART = {
  observe: 'observe.svg',
  detect: 'detect.svg',
  investigate: 'investigate.svg',
  handoff: 'handoff.svg',
}

function StoryIllustration({ chapter }) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={`story-illustration story-illustration--${chapter}`}
      decoding="async"
      height="420"
      loading="lazy"
      src={`${import.meta.env.BASE_URL}images/case-story/${CHAPTER_ART[chapter]}`}
      width="360"
    />
  )
}

export default StoryIllustration
