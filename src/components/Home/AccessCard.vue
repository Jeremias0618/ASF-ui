<template>
  <router-link class="home2-access" :to="to">
    <span class="home2-access__icon" aria-hidden="true">
      <FontAwesomeIcon :icon="icon" fixedWidth></FontAwesomeIcon>
    </span>
    <span class="home2-access__copy">
      <span class="home2-access__title">{{ title }}</span>
      <span class="home2-access__hint">{{ hint }}</span>
    </span>
    <span class="home2-access__chevron" aria-hidden="true">
      <FontAwesomeIcon icon="chevron-right" fixedWidth></FontAwesomeIcon>
    </span>
  </router-link>
</template>

<script>
  export default {
    name: 'HomeAccessCard',
    props: {
      to: {
        type: Object,
        required: true,
      },
      icon: {
        type: String,
        required: true,
      },
      title: {
        type: String,
        required: true,
      },
      hint: {
        type: String,
        required: true,
      },
    },
  };
</script>

<style lang="scss">
  .home2-access {
    align-items: flex-start;
    background: var(--h2-surface);
    border: 1px solid var(--h2-border);
    border-radius: 12px;
    box-sizing: border-box;
    color: inherit;
    display: grid;
    gap: 12px;
    grid-template-columns: auto minmax(0, 1fr) auto;
    height: 100%;
    min-height: 76px;
    padding: 14px 15px;
    text-decoration: none;
    transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;

    &:hover {
      background: color-mix(in srgb, var(--h2-soft) 55%, var(--h2-surface));
      border-color: color-mix(in srgb, var(--h2-brand) 55%, var(--h2-border));
      transform: translateY(-1px);

      .home2-access__chevron {
        color: var(--h2-brand-600);
        transform: translateX(2px);
      }
    }

    &:focus-visible {
      border-color: var(--h2-brand);
      outline: 2px solid var(--h2-brand);
      outline-offset: 2px;
    }

    &:active {
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;

      &:hover {
        transform: none;

        .home2-access__chevron {
          transform: none;
        }
      }
    }
  }

  .home2-access__icon {
    align-items: center;
    background: var(--h2-brand-50);
    border-radius: 10px;
    color: var(--h2-brand-600);
    display: inline-flex;
    flex-shrink: 0;
    font-size: 16px;
    height: 40px;
    justify-content: center;
    margin-top: 1px;
    width: 40px;
  }

  .home2-access__copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .home2-access__title {
    color: var(--h2-ink);
    display: -webkit-box;
    font-size: 14px;
    font-weight: 650;
    line-height: 1.3;
    overflow: hidden;
    word-break: break-word;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .home2-access__hint {
    color: var(--h2-muted-2);
    display: -webkit-box;
    font-size: var(--dash-secondary, 12.5px);
    line-height: 1.4;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }

  @container dashboard (min-width: 1850px) {
    .home2-access {
      min-height: 82px;
      padding: 15px 16px;
    }

    .home2-access__icon {
      font-size: 17px;
      height: 44px;
      width: 44px;
    }

    .home2-access__title {
      font-size: 15px;
    }
  }

  .home2-access__chevron {
    align-self: center;
    color: var(--h2-muted);
    font-size: 11px;
    transition: transform 0.16s ease, color 0.16s ease;
  }
</style>
