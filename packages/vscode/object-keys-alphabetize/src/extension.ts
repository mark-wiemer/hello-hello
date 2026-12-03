import * as vscode from 'vscode';
import { alphabetizeObjectLiteralAtOffset } from './alphabetize';

function isSupportedDocument(document: vscode.TextDocument): boolean {
    return (
        document.languageId === 'javascript' ||
        document.languageId === 'typescript' ||
        document.languageId === 'javascriptreact' ||
        document.languageId === 'typescriptreact'
    );
}

function sortObjectAtCursor(editor: vscode.TextEditor): void {
    if (!isSupportedDocument(editor.document)) {
        void vscode.window.showWarningMessage(
            'Alphabetize object keys supports JavaScript and TypeScript files.',
        );
        return;
    }

    const source = editor.document.getText();
    const offset = editor.document.offsetAt(editor.selection.active);
    const result = alphabetizeObjectLiteralAtOffset(source, offset);

    if (result === source) {
        void vscode.window.showInformationMessage(
            'No JavaScript or TypeScript object found at the cursor.',
        );
        return;
    }

    void editor.edit((editBuilder) => {
        editBuilder.replace(
            new vscode.Range(
                editor.document.positionAt(0),
                editor.document.positionAt(source.length),
            ),
            result,
        );
    });
}

export function activate(
    context: vscode.ExtensionContext,
): void {
    const sortDisposable = vscode.commands.registerCommand(
        'objectKeysAlphabetize.sort',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                return;
            }
            sortObjectAtCursor(editor);
        },
    );

    context.subscriptions.push(sortDisposable);
}

export function deactivate(): void {
    return;
}
