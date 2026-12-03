import * as vscode from 'vscode';
import {
    alphabetizeObjectLiteralAtOffset,
    alphabetizeObjectLiterals,
} from './alphabetize';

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

function sortObjectLiteralsOnSave(
    event: vscode.TextDocumentWillSaveEvent,
): void {
    const configuration =
        vscode.workspace.getConfiguration('objectKeysAlphabetize');
    if (!configuration.get<boolean>('sortOnSave', false)) {
        return;
    }
    if (!isSupportedDocument(event.document)) {
        return;
    }

    const source = event.document.getText();
    const result = alphabetizeObjectLiterals(source);
    if (result === source) {
        return;
    }

    event.waitUntil(
        Promise.resolve([
            vscode.TextEdit.replace(
                new vscode.Range(
                    event.document.positionAt(0),
                    event.document.positionAt(source.length),
                ),
                result,
            ),
        ]),
    );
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
    const sortOnSaveDisposable =
        vscode.workspace.onWillSaveTextDocument(sortObjectLiteralsOnSave);

    context.subscriptions.push(sortDisposable, sortOnSaveDisposable);
}

export function deactivate(): void {
    return;
}
