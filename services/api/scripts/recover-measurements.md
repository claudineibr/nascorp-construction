# Recuperação de boletins de uma empreitada

Rotina administrativa de uso pontual. A referência funcional é a [vinculação de nota a medições no Sienge](https://ajuda.sienge.com.br/support/solutions/articles/153000199122-como-vincular-uma-nota-com-medi%C3%A7%C3%A3o-de-contrato-). O artigo não especifica parâmetro numérico para o rateio de centavos. A reconciliação abaixo é própria do ONAVE.

## Antes de executar

Confirme a empresa, a obra por empreitada, o fornecedor, o orçamento ativo e a planilha liberada. Confira os documentos originais, as quantidades e os serviços da versão. Identifique compromissos anteriores e resolva sobreposições antes de ativar novos saldos. A rotina recusa pedido aberto do mesmo fornecedor na obra, classificação manual dos títulos no orçamento e novos boletins em contrato com medição operacional. Nesse último caso, só aceita conferir vínculos anteriores ou substituir um abatimento existente pelo detalhamento correspondente. Não apague esses registros para liberar a importação.

Use um arquivo JSON privado por contrato. Substitua os identificadores do exemplo pelos UUIDs do ambiente. Para uma quantidade consolidada, omita `unit_id` em todas as linhas daquele boletim. Quando houver detalhamento, use o UUID de cada casa. Informe `competence` no formato AAAA-MM-DD apenas se comprovada. Registre a referência original estável, a fonte e o preço unitário completo de material mais mão de obra.

```json
{
  "company_id": "<empresa>", "project_id": "<obra>", "supplier_id": "<fornecedor>",
  "contract_id": "<contrato>", "version_id": "<versão liberada>", "budget_id": "<orçamento>",
  "bulletins": [{
    "reference": "BM 01", "evidence": "Planilha assinada, aba 01, linha 15",
    "document_id": "<título>", "document_number": "123", "amount": "20.01",
    "lines": [{"item_id": "<item contratado>", "unit": "M2", "quantity": "2", "price": "10.005"}]
  }]
}
```

O lote aceita um título por boletim. Exige despesa aprovada com uma parcela integralmente paga ou totalmente em aberto, sem descontos, frete, retenções ou caução, destinada a um único centro da obra, sem etapa financeira explícita. A soma a preços completos arredondada em centavos deve coincidir com o título. A diferença entre essa soma e os valores arredondados linha a linha é distribuída pelos maiores restos entre etapas, serviços, itens e componentes. A rotina preserva a quantidade, grava a origem no item e não cria inspeções, aprovações técnicas ou títulos.

## Abatimento provisório

Se existir título confirmado sem planilha de quantidades, inclua em `bulletins` um registro como este. Confira o UUID, fornecedor, centro, valor, situação, evidência e referência nos documentos originais. Com título sem número, omita `document_number` e informe a descrição original exata.

```json
{
  "reference": "BM 6", "evidence": "Recibo conferido, falta a memória dos serviços",
  "document_id": "<título>", "document_description": "<descrição original>",
  "amount": "100.00", "provisional": true
}
```

O resultado `abatido` registra em Obras o vínculo ativo com o título, sua referência, evidência e responsável. A reserva reduz o compromisso sem criar OS, consumo, classificação por etapa, pagamento ou novo título. Não envie itens provisórios. O saldo deve cobrir os abatimentos e créditos diretos.

Quando chegar a planilha, mantenha a referência e o título, informe a nova evidência, retire `provisional` e envie `lines`. A rotina valida os itens, remove a reserva e grava o histórico na mesma transação. Confira o resultado `detalhado`, os saldos e o vínculo financeiro. Repita a prévia com a versão detalhada. Reapresentar o arquivo provisório após o detalhamento é recusado. O pagamento do título mantém o abatimento e o cancelamento válido libera a reserva.

## Execução

Na pasta `services/api` de Obras, use a configuração do ambiente conferido e uma sessão administrativa temporária com acesso de leitura e bloqueio às tabelas do ERP e de gravação em Obras. Mantenha a aplicação com suas permissões normais. Não execute durante outra operação nesses registros. A prévia usa as mesmas gravações dentro de uma transação serializável e desfaz tudo ao terminar. Uma falha cancela o lote.

```sh
python -m scripts.recover_measurements lote.json --operator "Nome do responsável"
```

Compare os itens, quantidades, centavos e títulos com a origem. Guarde o relatório e um backup consistente. Somente após autorização para aquele lote, acrescente `--apply UUID_DO_CONTRATO` ao comando, substituindo o UUID pelo identificador confirmado na prévia. O comando não cria contrato nem orçamento e não encerra pedidos.

## Conferência

Repita a prévia com o arquivo original. Cada boletim deve retornar `preservado`. Uma referência, um vínculo ou consumo divergente exige investigação. Compare os saldos por serviço, o realizado nas etapas, os documentos, as parcelas e os rateios com o levantamento anterior. A medição histórica registra a situação financeira do título e o consumo físico comprovado. O progresso derivado não muda datas nem percentuais manuais do cronograma. Não refaça pagamentos nem reverta o financeiro para desfazer uma importação. Em caso de inconsistência após a gravação, preserve a evidência e planeje a correção dos registros de Obras com base na cópia anterior.
