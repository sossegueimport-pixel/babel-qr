import * as React from 'react'
import { main, container, h1, text, footer, codeStyle } from './auth-styles'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Seu código de verificação — TouristTalk</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>TouristTalk — Confirme sua identidade</Heading>
        <Text style={text}>Use o código abaixo para confirmar sua identidade:</Text>
        <Text style={codeStyle}>{token}</Text>
        <Text style={footer}>
          Este código expira em breve. Se você não o solicitou, ignore este e-mail e não compartilhe o código.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

