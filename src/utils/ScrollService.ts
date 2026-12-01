let contentRef: HTMLIonContentElement | null = null;

export const ScrollService = {

    setContent(content: HTMLIonContentElement | null): void {
        contentRef = content;
    },

    async scrollTop(duration = 400): Promise<void> {
        await contentRef?.scrollToTop(duration);
    },

    async scrollBottom(duration = 400): Promise<void> {
        await contentRef?.scrollToBottom(duration);
    }

};