import * as React from 'react'
import { Dialog, DialogContent, DefaultDialogFooter } from '../dialog'
import { LinkButton } from '../lib/link-button'

interface ITermsAndConditionsProps {
  /** A function called when the dialog is dismissed. */
  readonly onDismissed: () => void
}

const repositoryUrl = 'https://github.com/flottokarotto/usagi'
const licenseUrl =
  'https://github.com/flottokarotto/usagi/blob/development/LICENSE'
const issuesUrl = 'https://github.com/flottokarotto/usagi/issues'
const githubLogosUrl = 'https://github.com/logos'

export class TermsAndConditions extends React.Component<
  ITermsAndConditionsProps,
  {}
> {
  public render() {
    return (
      <Dialog
        id="terms-and-conditions"
        title="Usagi Open Source License & Legal Notices"
        onSubmit={this.props.onDismissed}
        onDismissed={this.props.onDismissed}
      >
        <DialogContent>
          <p>
            Usagi Desktop is free, open-source software licensed under the{' '}
            <LinkButton uri={licenseUrl}>MIT License</LinkButton>. It is a fork
            and derivative work of GitHub Desktop (Copyright (c) GitHub, Inc.
            and Copyright (c) Usagi Contributors). Source code is available at{' '}
            <LinkButton uri={repositoryUrl}>{repositoryUrl}</LinkButton>.
          </p>

          <h2>Connecting to GitHub, GitLab, and Third-Party Services</h2>

          <p>
            When you configure Usagi Desktop to connect to GitHub.com, GitHub
            Enterprise Server, GitLab.com, or a self-hosted GitLab instance,
            your use of those remote services and accounts is governed by the
            terms of service and privacy policies of the respective service or
            instance operator.
          </p>

          <h2>Open Source Licenses and Notices</h2>

          <p>
            The MIT License and third-party open-source notices for bundled
            dependencies are available in the "License and Open Source Notices"
            dialog accessible from the About window.
          </p>

          <h2>Trademarks &amp; Non-Affiliation</h2>

          <p>
            Usagi Desktop is an independent community project and is not
            affiliated with, endorsed by, or sponsored by GitHub, Inc. or GitLab
            Inc.
          </p>

          <p>
            The MIT license grant does not cover third-party trademarks.
            GitHub®, GitHub Desktop™, GitHub for Mac, GitHub for Windows, the
            Octocat, and the Invertocat mark are trademarks of GitHub, Inc. (see{' '}
            <LinkButton uri={githubLogosUrl}>GitHub Logo Guidelines</LinkButton>
            ). GitLab® is a trademark of GitLab Inc.
          </p>

          <h2>Privacy</h2>

          <p>
            Usagi Desktop does not transmit usage telemetry or crash analytics
            to GitHub, GitLab, or third-party servers. Credentials and tokens
            are stored locally using your operating system's credential store.
          </p>

          <h2>Warranty &amp; Liability Disclaimer</h2>

          <p>
            THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
            EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
            MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
            NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS
            BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
            ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
            CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
            SOFTWARE.
          </p>

          <h2>Support &amp; Questions</h2>

          <p>
            For questions, bug reports, or legal notices regarding Usagi
            Desktop, please open an issue on{' '}
            <LinkButton uri={issuesUrl}>GitHub</LinkButton>.
          </p>
        </DialogContent>

        <DefaultDialogFooter />
      </Dialog>
    )
  }
}
